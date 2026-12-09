export type CustomerType = "company" | "government" | "individual" | "internal";
export type CustomerStatus = "active" | "inactive";
export type CustomerContractType = "fixed" | "hourly" | "retainer" | "other";

export type CustomerSocialLink = {
  platform: string;
  url: string;
};

export type CustomerContact = {
  name: string;
  role: string | null;
  email: string | null;
  phone: string | null;
  isPrimary: boolean;
};

export type Customer = {
  id: string;
  organizationId: string;
  name: string;
  type: CustomerType;
  description: string | null;
  status: CustomerStatus;
  industry: string | null;
  contractType: CustomerContractType;
  address: string | null;
  city: string | null;
  state: string | null;
  country: string | null;
  timezone: string | null;
  website: string | null;
  logoUrl: string | null;
  socialLinks: CustomerSocialLink[];
  contacts: CustomerContact[];
  createdAt: string;
  updatedAt: string;
};

export type CustomerSortBy =
  | "name"
  | "type"
  | "status"
  | "industry"
  | "contractType"
  | "timezone"
  | "createdAt";

export type CustomersQuery = {
  page: number;
  perPage: number;
  search?: string;
  status?: CustomerStatus;
  type?: CustomerType;
  industry?: string;
  contractType?: CustomerContractType;
  sortBy: CustomerSortBy;
  sortOrder: "asc" | "desc";
};

export type CustomersResponse = {
  data: Customer[];
  pagination: {
    page: number;
    perPage: number;
    total: number;
    totalPages: number;
  };
};
