/** ponytail: smallest runnable check — pending orders must not reduce remaining seats */

const OCCUPIES = new Set(["paid", "checked_in"]);

function remaining(capacity, bookings, excludeId) {
  let booked = 0;
  for (const b of bookings) {
    if (!OCCUPIES.has(b.status)) continue;
    if (excludeId && b.id === excludeId) continue;
    booked += b.partySize;
  }
  return Math.max(0, capacity - booked);
}

const capacity = 8;
const bookings = [
  { id: "a", status: "paid", partySize: 3 },
  { id: "b", status: "pending_payment", partySize: 4 },
];
const left = remaining(capacity, bookings);
if (left !== 5) {
  console.error("expected 5 seats left, got", left);
  process.exit(1);
}
console.log("sg-seats-selfcheck ok");