import { thumbnailResponse } from "../../../lib/art";
export const dynamic = "force-dynamic";
export async function GET(request: Request) {
  return thumbnailResponse(request);
}
