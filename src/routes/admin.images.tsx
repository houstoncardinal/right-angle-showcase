import { createFileRoute } from "@tanstack/react-router";

import { ImagesScreen } from "@/components/admin/ImagesScreen";
import { adminQueries, preload, useSeed } from "@/components/admin/preload";

export const Route = createFileRoute("/admin/images")({
  loader: ({ context }) => preload(context.queryClient, [adminQueries.images]),
  component: function AdminImages() {
    useSeed(Route.useLoaderData());
    return <ImagesScreen />;
  },
});
