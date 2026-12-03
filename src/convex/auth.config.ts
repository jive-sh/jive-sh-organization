import { organizationAuthConfig } from "jive-abstract-organization/app/index.js"
import { organization } from "./installed"

/** Trusts GitHub's published keys and Jive's issuer for organization workers and app members. */
export default organizationAuthConfig({ organization })
