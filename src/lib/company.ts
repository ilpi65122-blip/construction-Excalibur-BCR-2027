import company from '../../content/company.json';

export interface Company {
  name: string;
  address: string;
  kvk: string;
  btw: string;
  email: string;
  phone: string;
  whatsapp: string | null;
}
export const COMPANY: Company = company;

/** True while a value is still a stand-in (R-PH1 blocks production while one is shown). */
export const isPlaceholder = (v: string | null | undefined) => !v || v.includes('PLACEHOLDER');
