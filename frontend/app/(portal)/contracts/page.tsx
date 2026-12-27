import type { Metadata } from "next";
import ActivityHub from "../../components/ActivityHub";

export const metadata: Metadata = {
  title: "Zmluvy a zákazky",
};

export default function ContractsPage() {
  return <ActivityHub initialTab="in_progress" />;
}
