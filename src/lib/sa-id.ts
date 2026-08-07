/**
 * South African ID number validation.
 *
 * The 13 digits are structured YYMMDD SSSS C A Z:
 *   0-5   date of birth
 *   6-9   sequence — 0000-4999 female, 5000-9999 male
 *   10    citizenship — 0 SA citizen, 1 permanent resident
 *   11    historically a race classifier, unused since 1994
 *   12    Luhn check digit
 *
 * Getting this right matters: an ID typo silently misroutes an estate at Home
 * Affairs, and the family only finds out weeks later.
 */

export type IdDetails = {
  dateOfBirth: Date;
  gender: "female" | "male";
  citizenship: "citizen" | "permanent resident";
};

export type IdResult =
  | { valid: true; details: IdDetails }
  | { valid: false; error: string };

/** Luhn checksum over the first 12 digits, compared against the 13th. */
function luhnValid(id: string): boolean {
  let sum = 0;
  // Walk right-to-left across the first 12 digits, doubling every second one.
  for (let i = 11; i >= 0; i--) {
    let d = Number(id[i]);
    if ((11 - i) % 2 === 0) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    sum += d;
  }
  return (10 - (sum % 10)) % 10 === Number(id[12]);
}

/**
 * Resolve the two-digit year. An ID cannot belong to someone not yet born, so
 * a year that would land in the future must be last century.
 */
function resolveYear(yy: number): number {
  const currentYY = new Date().getFullYear() % 100;
  return yy > currentYY ? 1900 + yy : 2000 + yy;
}

export function validateSaId(raw: string): IdResult {
  const id = raw.replace(/\s|-/g, "");

  if (!id) return { valid: false, error: "Enter the ID number." };
  if (!/^\d+$/.test(id)) return { valid: false, error: "An ID number contains digits only." };
  if (id.length !== 13) {
    return {
      valid: false,
      error: `An ID number is 13 digits — this one has ${id.length}.`,
    };
  }

  const yy = Number(id.slice(0, 2));
  const mm = Number(id.slice(2, 4));
  const dd = Number(id.slice(4, 6));

  if (mm < 1 || mm > 12) return { valid: false, error: "Digits 3 and 4 should be a month between 01 and 12." };

  const year = resolveYear(yy);
  const dob = new Date(Date.UTC(year, mm - 1, dd));
  // Catches 31 February and similar — Date would roll it forward silently.
  if (dob.getUTCMonth() !== mm - 1 || dob.getUTCDate() !== dd) {
    return { valid: false, error: "The first six digits aren't a real date." };
  }

  if (!luhnValid(id)) {
    return { valid: false, error: "That ID number doesn't check out. Please compare it against the document." };
  }

  const citizenshipDigit = id[10];
  if (citizenshipDigit !== "0" && citizenshipDigit !== "1") {
    return { valid: false, error: "That ID number doesn't check out. Please compare it against the document." };
  }

  return {
    valid: true,
    details: {
      dateOfBirth: dob,
      gender: Number(id.slice(6, 10)) >= 5000 ? "male" : "female",
      citizenship: citizenshipDigit === "0" ? "citizen" : "permanent resident",
    },
  };
}

/**
 * A death date has to sit between the birth date and today. This catches the
 * common case of an ID and a date of death that belong to different people.
 */
export function validateDateOfDeath(dateOfDeath: string, dob?: Date): string | null {
  if (!dateOfDeath) return "Enter the date of death.";

  const dod = new Date(dateOfDeath);
  if (Number.isNaN(dod.getTime())) return "That isn't a valid date.";

  const today = new Date();
  today.setHours(23, 59, 59, 999);
  if (dod > today) return "The date of death can't be in the future.";

  if (dob) {
    if (dod < dob) return "The date of death is before the date of birth in this ID number.";
    const age = (dod.getTime() - dob.getTime()) / (365.25 * 24 * 60 * 60 * 1000);
    if (age > 120) return "That would make them over 120 — please check the ID number and the date.";
  }
  return null;
}

export const PROVINCES = [
  "Eastern Cape", "Free State", "Gauteng", "KwaZulu-Natal", "Limpopo",
  "Mpumalanga", "Northern Cape", "North West", "Western Cape",
] as const;

export const RELATIONSHIPS = [
  "Spouse or partner", "Child", "Parent", "Sibling",
  "Other family member", "Executor", "Attorney or advisor",
] as const;
