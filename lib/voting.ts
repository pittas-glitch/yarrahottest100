export const VOTING_LOCK_ISO =
  process.env.NEXT_PUBLIC_VOTING_LOCK_ISO || "2027-01-04T23:59:00+11:00";

const deadline = new Date(VOTING_LOCK_ISO);
const zone = { timeZone: "Australia/Melbourne" };
const date = deadline.toLocaleDateString("en-AU", { ...zone, dateStyle: "long" });
const time = deadline.toLocaleTimeString("en-AU", {
  ...zone, hour: "numeric", minute: "2-digit", hour12: true, timeZoneName: "short",
}).replace(/\s+([ap]m)/i, (_, period) => period.toLowerCase());

export const VOTING_LABEL = date + " · " + time;

export function isVotingLocked() {
  return Date.now() >= deadline.getTime();
}
