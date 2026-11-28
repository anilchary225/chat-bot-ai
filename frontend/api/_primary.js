import { proxyApi } from "../server/apiProxy.js";

export default { fetch: (request) => proxyApi(request, "primary") };
