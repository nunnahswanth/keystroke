import { Shell } from "@/components/nulo/Shell";
import { TypingTest } from "@/components/TypingTest";

export default function Page() {
  return (
    <Shell app="Type" repo="nulo-type" tagline="Typing speed test">
      <TypingTest />
    </Shell>
  );
}
