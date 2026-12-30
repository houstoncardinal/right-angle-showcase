/**
 * Zod speeds up validation by compiling code with `new Function`, which the
 * site's Content-Security-Policy (src/lib/csp.ts) forbids. Validation works
 * either way, but zod's probe for it shows up as a policy violation, so pages
 * switch zod to its interpreted mode before it loads: this runs as an inline
 * head script (src/routes/__root.tsx), ahead of the site's module scripts,
 * and zod reads globalThis.__zod_globalConfig when it starts.
 */
export const ZOD_BOOT_SCRIPT =
  "globalThis.__zod_globalConfig=Object.assign(globalThis.__zod_globalConfig||{},{jitless:true});";
