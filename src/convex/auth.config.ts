import { organizationAuthConfig } from "jive-abstract-organization/app/auth-config.js"
import { organization } from "./organization"

/** Trusts GitHub's published keys and Jive's issuer for organization workers and app members. */
export default organizationAuthConfig({ organization })
