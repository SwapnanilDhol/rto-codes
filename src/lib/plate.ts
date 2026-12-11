import { indiaStatesWithDistricts, type District, type State } from "@/data/districts";
import { getCodeUrl, getStateUrl } from "@/lib/state-content";

export type PlatePart = {
  /** What this part of the plate is, e.g. "State". */
  label: string;
  /** The characters from the plate, e.g. "MH". */
  value: string;
  /** What they stand for, e.g. "Maharashtra". */
  meaning: string;
  detail: string;
  href?: string;
};

export type PlateResult =
  | { kind: "empty" }
  | {
      kind: "standard" | "bh";
      /** The plate with standard spacing, e.g. "MH 12 AB 1234". */
      formatted: string;
      /** False while the number is still being typed. */
      complete: boolean;
      headline: string;
      parts: PlatePart[];
      notes: string[];
    }
  | { kind: "unknown"; formatted: string; message: string };

// Marks that differ from the state code the dataset files a state under.
const STATE_CODE_ALIASES: Record<string, { code: string; note: string }> = {
  TG: {
    code: "TS",
    note: "TG is Telangana's current mark, used for registrations since March 2024. Older vehicles carry TS; both belong to the same offices.",
  },
  OR: {
    code: "OD",
    note: "OR is the older mark for Odisha, from before the state switched new registrations to OD in 2012.",
  },
  UA: {
    code: "UK",
    note: "UA is the older mark for Uttarakhand. New registrations use UK.",
  },
};

const statesByCode = new Map(indiaStatesWithDistricts.map((state) => [state.code, state]));

function findOffice(state: State, typedStateCode: string, officeNumber: string): District | null {
  const candidates = [`${state.code}-${officeNumber}`, `${typedStateCode}-${officeNumber}`];
  return (
    state.districts.find(
      (district) =>
        candidates.includes(district.rtoCode) ||
        (district.alternateCodes ?? []).some((code) => candidates.includes(code))
    ) ?? null
  );
}

function decodeBharatSeries(year: string, number: string, letters: string): PlateResult {
  const formatted = [year, "BH", number, letters].filter(Boolean).join(" ");
  const complete = number.length === 4 && letters.length >= 1;
  const fullYear = 2000 + Number(year);
  const notes: string[] = [];

  if (fullYear < 2021) {
    notes.push("The BH series began in 2021, so a year before 21 would be unusual.");
  }
  if (/[IO]/.test(letters)) {
    notes.push("BH series letters do not use I or O, to avoid confusion with 1 and 0.");
  }

  const parts: PlatePart[] = [
    {
      label: "Year",
      value: year,
      meaning: String(fullYear),
      detail: "The year the vehicle was first registered.",
    },
    {
      label: "Series",
      value: "BH",
      meaning: "Bharat series",
      detail:
        "A national registration that is not tied to one state or RTO, for owners who move between states.",
      href: "/blog/bh-series-number-plate-explained",
    },
  ];
  if (number) {
    parts.push({
      label: "Number",
      value: number,
      meaning: "Vehicle number",
      detail: "A four-digit number from 0000 to 9999.",
    });
  }
  if (letters) {
    parts.push({
      label: "Letters",
      value: letters,
      meaning: "Series letters",
      detail: "One or two letters that extend the series once the numbers run out.",
    });
  }

  return {
    kind: "bh",
    formatted,
    complete,
    headline: complete
      ? `${formatted} is a Bharat (BH) series plate, first registered in ${fullYear}.`
      : `This looks like a Bharat (BH) series plate from ${fullYear}.`,
    parts,
    notes,
  };
}

/** Explain an Indian vehicle registration number, even a partly typed one. */
export function decodePlate(input: string): PlateResult {
  const plate = input.toUpperCase().replace(/[^A-Z0-9]/g, "");
  if (!plate) return { kind: "empty" };

  const bharat = plate.match(/^(\d{2})BH(\d{0,4})([A-Z]{0,2})$/);
  if (bharat) return decodeBharatSeries(bharat[1], bharat[2], bharat[3]);

  if (/^\d/.test(plate)) {
    return {
      kind: "unknown",
      formatted: plate,
      message:
        "Plates that start with digits are usually Bharat (BH) series, written as year, BH, four digits, then one or two letters: 22 BH 1234 AA.",
    };
  }

  const standard = plate.match(/^([A-Z]{2})(\d{0,2})([A-Z]{0,3})(\d{0,4})$/);
  if (!standard) {
    return {
      kind: "unknown",
      formatted: plate,
      message:
        "That does not match the standard format: two letters for the state, an office number, up to three series letters, then up to four digits, as in MH 12 AB 1234.",
    };
  }

  const [, typedStateCode, typedOfficeDigits, letters, number] = standard;
  // A lone digit with nothing after it is probably half of a two-digit office number.
  const officeDigits =
    typedOfficeDigits.length === 1 && !letters && !number ? "" : typedOfficeDigits;
  const alias = STATE_CODE_ALIASES[typedStateCode];
  const state = statesByCode.get(alias?.code ?? typedStateCode) ?? null;

  if (!state) {
    return {
      kind: "unknown",
      formatted: plate,
      message: `${typedStateCode} is not a state or union territory code in this dataset. Temporary, trade, diplomatic and defence plates use other formats.`,
    };
  }

  // Delhi writes its vehicle-class letter against the office number: DL 4C AF 1234.
  const formatted =
    typedStateCode === "DL" && letters.length > 1
      ? [typedStateCode, `${officeDigits}${letters[0]}`, letters.slice(1), number].filter(Boolean).join(" ")
      : [typedStateCode, typedOfficeDigits, letters, number].filter(Boolean).join(" ");
  const officeNumber = officeDigits.padStart(2, "0");
  const office = officeDigits ? findOffice(state, typedStateCode, officeNumber) : null;
  // A few offices are listed with a letter of their own, such as TN-15Z or UP-32A.
  const suffixOffice =
    officeDigits && letters ? findOffice(state, typedStateCode, `${officeNumber}${letters[0]}`) : null;
  const complete = officeDigits.length > 0 && number.length === 4;
  const notes: string[] = [];

  if (alias) notes.push(alias.note);
  if (suffixOffice) {
    notes.push(
      `The dataset also lists ${suffixOffice.rtoCode} (${suffixOffice.name.trim()}) as a code of its own, so a plate starting ${typedStateCode} ${officeDigits} ${letters[0]} may belong to that office instead.`
    );
  }
  if (state.code === "DL" && letters) {
    notes.push(
      "In Delhi the first letter after the office number can show the vehicle class: C for cars and S for two-wheelers."
    );
  }

  const parts: PlatePart[] = [
    {
      label: "State",
      value: typedStateCode,
      meaning: state.name,
      detail: "The first two letters name the state or union territory that issued the registration.",
      href: getStateUrl(state),
    },
  ];
  if (officeDigits) {
    parts.push({
      label: "RTO",
      value: officeDigits,
      meaning: office ? office.name.trim() : "Not in the dataset",
      detail: office
        ? `${office.rtoCode} is the office or area where the vehicle was registered.`
        : `No office is listed for ${typedStateCode}-${officeNumber}. The number may still be valid; the dataset can lag new offices.`,
      href: office ? getCodeUrl(office.rtoCode) : undefined,
    });
  }
  if (letters) {
    parts.push({
      label: "Series",
      value: letters,
      meaning: "Series letters",
      detail: "Issued in order by the office. When one series reaches 9999, the next letters begin.",
    });
  }
  if (number) {
    parts.push({
      label: "Number",
      value: number,
      meaning: "Vehicle number",
      detail: "The vehicle's own number within the series, from 0001 to 9999.",
    });
  }

  let headline: string;
  if (office) {
    headline = complete
      ? `${formatted} was registered at ${office.name.trim()}, ${state.name}.`
      : `${typedStateCode} ${officeDigits} is ${office.name.trim()}, ${state.name}.`;
  } else if (officeDigits) {
    headline = `${typedStateCode} is ${state.name}, but office ${officeNumber} is not in the dataset.`;
  } else {
    headline = `${typedStateCode} is ${state.name}. Keep typing for the office.`;
  }

  return { kind: "standard", formatted, complete, headline, parts, notes };
}
