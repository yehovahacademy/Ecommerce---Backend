import bcrypt from "bcryptjs";
import { prisma } from "../config/prisma.js";
import { generateToken } from "../utils/generateToken.js";
import { fetchSupabaseUser, isSupabaseConfigured } from "../utils/supabaseAuth.js";


export const registerUser = async (req, res) => {
    try {

        const {name, email, password} = req.body;

        if(!name||!email||!password){
            return res.status(400).json({
                success:false,
                message:"All fields are required"
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        

        if(password.length < 8){
            return res.status(400).json({
                success:false,
                message:"Pasword must contain atleast 8 characters"
            });
        }

        const existingUser = await prisma.user.findUnique({
            where: {email: normalizedEmail},
        });

        if(existingUser){
            return res.status(400).json({
                success:false,
                message:"Email is already registered"
            });
        }

        const passwordHash = await bcrypt.hash(password,12);

        const user = await prisma.user.create({
            data:{
                name,
                email: normalizedEmail,
                passwordHash,
                role:"USER",
            },
            select: {
                id:true,
                name:true,
                email:true,
                role:true,
            },
        });

        const token = generateToken(user);

        return res.status(201).json({
            success:true,
            message:"Registration Successful",
            token,
            user
        });
    } catch(error){
    console.error("Registration error:", error);

    return res.status(500).json({
        success:false,
        message:"Registartion failed"
    });
    }
};

export const loginUser = async (req, res) => {
   try {

    const {email, password} = req.body;

    if(!email|| !password){
        return res.status(400).json({
            success:false,
            message:"The following fields are required"
        });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const user = await prisma.user.findUnique({
        where:{email: normalizedEmail}
    })

    if (!user || !user.passwordHash) {
    return res.status(401).json({
        success: false,
        message: "Invalid email or password"
    });
}

const isPasswordValid = await bcrypt.compare(
    password,
    user.passwordHash
);

if (!isPasswordValid) {
    return res.status(401).json({
        success: false,
        message: "Invalid email or password"
    });
}

    if(user.role !== "USER"){
        return res.status(403).json({
            success: false,
            message: "Customer access denied"
        });
    }

    const token = generateToken(user);

    return res.status(200).json({
        success:true,
        message: "Login Successful",
        token,
        user:{
            id: user.id,
            name: user.name,
            email: user.email,
            role: user.role
        }

    })
   } catch(error){
    console.error("Login error:", error);

    return res.status(500).json({
        success: false,
        message: "Login failed"
    })

   }
};

// POST /api/auth/supabase  { accessToken }
// Google sign-in on the storefront goes through Supabase Auth; the browser
// sends the Supabase session's access token here and gets our own JWT back.
// The account is found by its Supabase ID, then by email (linking an existing
// email + password account), and is created on first sign-in otherwise.
export const supabaseUserLogin = async (req, res) => {
    try {
        const { accessToken } = req.body || {};

        if (!isSupabaseConfigured()) {
            console.error("Supabase user login: SUPABASE_URL or SUPABASE_ANON_KEY is not set");
            return res.status(500).json({
                success: false,
                message: "Google sign-in is not configured"
            });
        }

        if (!accessToken) {
            return res.status(400).json({
                success: false,
                message: "Supabase access token is required"
            });
        }

        const supabaseUser = await fetchSupabaseUser(accessToken);

        if (!supabaseUser) {
            return res.status(401).json({
                success: false,
                message: "Google account verification failed"
            });
        }

        const email = supabaseUser.email.toLowerCase();
        const meta = supabaseUser.user_metadata || {};
        const avatarUrl = meta.avatar_url || meta.picture || null;

        let user =
            (await prisma.user.findUnique({ where: { supabaseId: supabaseUser.id } })) ||
            (await prisma.user.findUnique({ where: { email } }));

        if (user && user.role !== "USER") {
            return res.status(403).json({
                success: false,
                message: "Customer access denied"
            });
        }

        if (user && user.supabaseId && user.supabaseId !== supabaseUser.id) {
            return res.status(403).json({
                success: false,
                message: "This email is linked to a different Google account"
            });
        }

        if (!user) {
            user = await prisma.user.create({
                data: {
                    name: (meta.full_name || meta.name || email.split("@")[0]).trim(),
                    email,
                    supabaseId: supabaseUser.id,
                    avatarUrl,
                    role: "USER",
                },
            });
        } else if (!user.supabaseId) {
            user = await prisma.user.update({
                where: { id: user.id },
                data: { supabaseId: supabaseUser.id, avatarUrl: user.avatarUrl || avatarUrl },
            });
        }

        return res.status(200).json({
            success: true,
            message: "Login Successful",
            token: generateToken(user),
            user: {
                id: user.id,
                name: user.name,
                email: user.email,
                role: user.role
            }
        });
    } catch (error) {
        console.error("Supabase user login error:", error);

        return res.status(500).json({
            success: false,
            message: "Google sign-in failed"
        });
    }
};
