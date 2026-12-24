import { AddSong } from "./add-song";
import { Catalogue } from "./catalogue";
import { isAuthEnabled } from "./lib/auth";
import { getSongs } from "./lib/catalog";
import { isAlignmentConfigured } from "./lib/pipeline";
import { requirePageSession } from "./lib/require-session";
import { isStorageConfigured } from "./lib/storage";

// The library manifest and the auth banner both reflect runtime state.
export const dynamic = "force-dynamic";

export default async function Library() {
  await requirePageSession();
  const songs = await getSongs();
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-2xl flex-col gap-8 px-6 py-12">
      <header className="space-y-1">
        <h1 className="font-display text-4xl tracking-tight">
          aubron <span className="text-neon">karaoke</span>
        </h1>
        <p className="text-sm text-white/40">
          Stem-split playback · live mic mixing · word-timed lyrics · a retro mode with all the
          downsides lovingly preserved.
        </p>
      </header>

      <Catalogue
        songs={songs.map((s) => ({
          id: s.id,
          title: s.title,
          artist: s.artist,
          duration: s.duration,
          wordTimed: s.wordTimed,
          hasLyrics: s.lyrics.length > 0,
          lyricsStatus: s.lyricsStatus,
          addedAt: s.addedAt,
          artUrl: s.artUrl,
        }))}
      />

      <section className="space-y-2">
        <h2 className="text-xs font-medium uppercase tracking-widest text-white/40">
          Sing something of yours
        </h2>
        <AddSong
          libraryEnabled={isStorageConfigured()}
          alignmentEnabled={isAlignmentConfigured()}
        />
        {!isStorageConfigured() && (
          <p className="text-[11px] leading-snug text-white/30">
            Library storage is not configured, so dropped files only play in this tab. Point{" "}
            <code className="text-white/50">STORAGE_*</code> at a private S3-compatible bucket
            (README: Storage) and ingest becomes one click: upload → stem separation → timed lyrics
            → in the collection.
          </p>
        )}
      </section>

      {!isAuthEnabled() && (
        <p className="rounded-xl border border-amber-400/20 bg-amber-400/5 px-4 py-3 text-xs text-amber-200/70">
          Auth is off (KARAOKE_PASSCODE is not set). Fine for the built-in public-domain demo, but
          set a passcode before deploying a real library — lawfully acquired ≠ lawfully
          redistributed.
        </p>
      )}
    </main>
  );
}
