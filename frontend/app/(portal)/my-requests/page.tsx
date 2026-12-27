import type { Metadata } from "next";
import ActivityHub from "../../components/ActivityHub";

export const metadata: Metadata = {
  title: "Moje aktivity",
};

export default function MyRequestsPage() {
  return <ActivityHub />;
}
