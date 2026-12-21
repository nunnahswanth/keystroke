import { Shell } from "@/components/ui/Shell";
import { TypingTest } from "@/components/TypingTest";

export default function Page() {
  return (
    <Shell app="Keystroke" repo="keystroke" tagline="Typing speed test">
      <TypingTest />
    </Shell>
  );
}
