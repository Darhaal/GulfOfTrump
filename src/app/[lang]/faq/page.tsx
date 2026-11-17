import { infoRoute } from "../infoRoute";

const route = infoRoute("/faq");

export const generateMetadata = route.generateMetadata;
export default route.Page;
