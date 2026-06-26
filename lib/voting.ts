export const VOTING_LOCK_ISO = process.env.NEXT_PUBLIC_VOTING_LOCK_ISO || "2026-12-20T21:00:00+11:00";
export function isVotingLocked(){return Date.now() >= new Date(VOTING_LOCK_ISO).getTime()}
