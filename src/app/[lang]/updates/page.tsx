import { infoRoute } from "../infoRoute";

const route = infoRoute("/updates");

export const generateMetadata = route.generateMetadata;
export default route.Page;
