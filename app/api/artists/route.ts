import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
export async function GET(){try{const user=await requireUser(); const artists=await prisma.artist.findMany({orderBy:{name:"asc"},include:{_count:{select:{songs:true}},submissions:{where:{userId:user.id},select:{id:true}}}}); return NextResponse.json({artists:artists.map(a=>({id:a.id,name:a.name,songCount:a._count.songs,completed:a.submissions.length>0}))})}catch{return NextResponse.json({error:"Unauthorised"},{status:401})}}
