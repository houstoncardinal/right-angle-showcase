/**
 * Server functions behind /admin › Gov contracts. The data module is imported
 * inside each handler so it (and the SAM.gov key it reads) never reaches the
 * browser bundle.
 */
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

export type {
  Award,
  ContractFilters,
  ContractIntel,
  Opportunity,
  OpportunityReport,
} from "./contracts";

const naics = z
  .array(z.string().regex(/^\d{2,6}$/))
  .min(1)
  .max(25)
  .transform((codes) => [...new Set(codes)].sort());
const states = z
  .array(z.string().regex(/^[A-Z]{2}$/))
  .max(60)
  .transform((codes) => [...new Set(codes)].sort());

/** Federal spending in the company's market (USAspending.gov, no key needed). */
export const getContractIntel = createServerFn({ method: "GET" })
  .validator(
    z.object({
      naics,
      states,
      months: z.union([z.literal(12), z.literal(24), z.literal(36)]),
      fresh: z.boolean().optional(),
    }),
  )
  .handler(async ({ data }) => {
    const { contractIntel } = await import("./contracts");
    return contractIntel(
      { naics: data.naics, states: data.states, months: data.months },
      data.fresh ?? false,
    );
  });

/** Open SAM.gov notices for the company's NAICS codes (needs SAM_GOV_API_KEY). */
export const getOpportunities = createServerFn({ method: "GET" })
  .validator(
    z.object({
      naics,
      states,
      days: z.number().int().min(7).max(90),
      fresh: z.boolean().optional(),
    }),
  )
  .handler(async ({ data }) => {
    const { opportunities } = await import("./contracts");
    return opportunities(data.naics, data.states, data.days, data.fresh ?? false);
  });
