import Image from "next/image"

/** Centred single-task screen: login, choose a password. */
export function AuthScreen({ title, intro, children }: { title: string; intro: string; children: React.ReactNode }) {
  return (
    <main id="main" tabIndex={-1} className="grid min-h-svh place-items-center px-5 py-10">
      <div className="flex w-full max-w-sm flex-col gap-8">
        <header className="flex flex-col items-center gap-5 text-center">
          <Image src="/logo.png" alt="Alpha King" width={80} height={80} preload className="size-20 rounded-full" />
          <div className="flex flex-col gap-2">
            <h1 className="type-headline">{title}</h1>
            <p className="type-body text-muted-foreground">{intro}</p>
          </div>
        </header>
        {children}
      </div>
    </main>
  )
}
