import PublicLayout from "@/layout/public-layout";
import { MapSkeleton } from "./components/spatial-map-canvas";

export default function Loading() {
  return (
    <PublicLayout>
      <MapSkeleton />
    </PublicLayout>
  );
}
