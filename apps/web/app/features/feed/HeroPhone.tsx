// The home page's banner on phones: the same stories as Hero.tsx, one at a time across the full width. The
// track is a native sideways scroller, so a swipe follows the finger; it turns by itself until the reader
// touches it. A story without a picture of its own reads as its headline on the site's orange.
import { useEffect, useRef, useState } from "react";
import { shortAddresses } from "@aihot/contracts/addresses";
import { sourceIcon } from "@aihot/site/brand/source-icons.ts";
import { IntentLink } from "../../components/ui/IntentLink";
import { Picture } from "../../components/ui/Picture";
import { SourceAvatar } from "../../components/ui/SourceAvatar";
import { cardSource } from "../../lib/format";
import { useT } from "../../lib/i18n";
import { reducedMotion } from "../../lib/motion";
import type { HeroStory } from "./hero-stories";

export function HeroPhone({ stories }: { stories: HeroStory[] }) {
  const t = useT();
  const [at, setAt] = useState(0);
  const [paused, setPaused] = useState(false);
  const [inView, setInView] = useState(true);
  const box = useRef<HTMLElement>(null);
  const track = useRef<HTMLUListElement>(null);
  // A finger on the track: what scrolls it then is the reader, not the timer.
  const held = useRef(false);

  // Out of sight or in a hidden tab nothing turns.
  useEffect(() => {
    let seen = true;
    const update = () => setInView(seen && !document.hidden);
    const watch = new IntersectionObserver(([entry]) => { seen = entry!.isIntersecting; update(); }, { threshold: 0.5 });
    watch.observe(box.current!);
    document.addEventListener("visibilitychange", update);
    return () => {
      watch.disconnect();
      document.removeEventListener("visibilitychange", update);
    };
  }, []);

  const next = () => {
    const el = track.current!;
    el.scrollTo({ left: ((at + 1) % stories.length) * el.clientWidth, behavior: reducedMotion() ? "instant" : "smooth" });
  };
  const onScroll = () => {
    const el = track.current!;
    if (held.current) setPaused(true);
    if (el.clientWidth) setAt(Math.min(stories.length - 1, Math.max(0, Math.round(el.scrollLeft / el.clientWidth))));
  };

  return (
    <section ref={box} aria-label={t("近期值得看", "Worth reading")} className={`hero-phone ${inView ? "" : "is-away"}`}>
      <ul ref={track} className="hero-track scrollbar-none" onScroll={onScroll} onTouchStart={() => { held.current = true; }} onTouchEnd={() => { held.current = false; }} onTouchCancel={() => { held.current = false; }} onFocus={(e) => e.target.matches(":focus-visible") && setPaused(true)}>
        {stories.map((s) => {
          const source = cardSource(s.source);
          return (
            <li key={s.id} className="hero-slide">
              {s.cover
                ? <span className="hero-slide-top"><Picture src={s.cover.fullUrl || s.cover.poster || s.cover.url} srcSet={s.cover.srcSet} sizes="100vw" alt="" loading="lazy" decoding="async" /></span>
                : <span className="hero-slide-top is-words" aria-hidden="true"><span>{s.title}</span></span>}
              <span className="hero-slide-source">
                <SourceAvatar id={source.id} name={source.name} iconUrl={sourceIcon(source.id) ?? source.iconUrl} iconSrcSet={sourceIcon(source.id) ? undefined : source.iconSrcSet} size={20} />
                <span className="min-w-0 truncate">{source.name}</span>
              </span>
              {s.cover ? <span className="hero-slide-title" aria-hidden="true">{s.title}</span> : s.summary && <span className="hero-slide-summary">{shortAddresses(s.summary)}</span>}
              <IntentLink viewTransition to={`/items/${s.id}`} aria-label={s.title} className="absolute inset-0" />
            </li>
          );
        })}
      </ul>
      <div className="hero-steps">
        <span className="hero-marks" aria-hidden="true">
          {stories.map((s, i) => (
            <span key={s.id} data-on={i === at || undefined}>
              {i === at && <span className={paused ? "is-still" : ""} onAnimationEnd={next} />}
            </span>
          ))}
        </span>
        <button type="button" className="hero-hold" onClick={() => setPaused(!paused)} aria-label={paused ? t("繼續輪播", "Play") : t("暫停輪播", "Pause")}>
          <span className="hero-pause-mark" data-paused={paused || undefined} aria-hidden="true" />
        </button>
      </div>
    </section>
  );
}
