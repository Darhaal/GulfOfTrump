import { infoRoute } from "../infoRoute";

const route = infoRoute("/press");

export const generateMetadata = route.generateMetadata;
export default route.Page;
