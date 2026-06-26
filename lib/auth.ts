import { cookies } from "next/headers";
import { jwtVerify, SignJWT } from "jose";
import { prisma } from "@/lib/prisma";
const COOKIE_NAME = "yarra_session";
function getSecret(){const secret=process.env.JWT_SECRET;if(!secret) throw new Error("Missing JWT_SECRET in .env");return new TextEncoder().encode(secret)}
export async function createSession(userId:string){const token=await new SignJWT({userId}).setProtectedHeader({alg:"HS256"}).setIssuedAt().setExpirationTime("30d").sign(getSecret()); const c=await cookies(); c.set(COOKIE_NAME,token,{httpOnly:true,sameSite:"lax",secure:process.env.NODE_ENV==="production",path:"/",maxAge:60*60*24*30})}
export async function clearSession(){const c=await cookies(); c.set(COOKIE_NAME,"",{path:"/",maxAge:0})}
export async function getCurrentUser(){const c=await cookies(); const token=c.get(COOKIE_NAME)?.value; if(!token)return null; try{const verified=await jwtVerify(token,getSecret()); const userId=verified.payload.userId; if(typeof userId!=="string")return null; return prisma.user.findUnique({where:{id:userId},select:{id:true,email:true,displayName:true,role:true}})}catch{return null}}
export async function requireUser(){const user=await getCurrentUser(); if(!user) throw new Error("Unauthorised"); return user}
