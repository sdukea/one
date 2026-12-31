import { ButtonLink } from "@/components/ui/button";
import { Wordmark } from "@/components/layout/wordmark";

export default function NotFound() {
  return (
    <main className="mx-auto grid min-h-dvh max-w-6xl content-center justify-items-start gap-6 px-5 sm:px-8">
      <Wordmark />
      <h1 className="display text-3xl">Nothing here</h1>
      <p className="max-w-md text-muted">The page doesn’t exist, or its owner made it private.</p>
      <ButtonLink href="/">Go to the front page</ButtonLink>
    </main>
  );
}
