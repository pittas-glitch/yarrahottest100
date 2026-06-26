import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { createSession } from "@/lib/auth";
export async function POST(req:Request){const {email,password}=await req.json(); const cleanEmail=String(email||"").trim().toLowerCase(); const user=await prisma.user.findUnique({where:{email:cleanEmail}}); if(!user)return NextResponse.json({error:"Invalid email or password."},{status:401}); const valid=await bcrypt.compare(String(password||""),user.passwordHash); if(!valid)return NextResponse.json({error:"Invalid email or password."},{status:401}); await createSession(user.id); return NextResponse.json({user:{id:user.id,email:user.email,displayName:user.displayName,role:user.role}})}
