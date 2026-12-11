import { siteConfig } from "@/lib/site";
import { getAllCodeRecords, getCodeUrl, getStateUrl } from "@/lib/state-content";

export type DatasetRow = {
  code: string;
  office: string;
  state: string;
  stateCode: string;
  alternateCodes: string[];
  url: string;
  stateUrl: string;
};

/** Every code in the dataset as a flat row, in state and code order. */
export function getDatasetRows(): DatasetRow[] {
  return getAllCodeRecords().map(({ state, district }) => ({
    code: district.rtoCode,
    office: district.name.trim(),
    state: state.name,
    stateCode: state.code,
    alternateCodes: district.alternateCodes ?? [],
    url: `${siteConfig.url}${getCodeUrl(district.rtoCode)}`,
    stateUrl: `${siteConfig.url}${getStateUrl(state)}`,
  }));
}
