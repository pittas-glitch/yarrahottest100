import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = {title:"Hottest 100 - Yarra Crew Edition",description:"Private Hottest 100 voting app for the Yarra Crew."};
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="en"><body>{children}</body></html>}
