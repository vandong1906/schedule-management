import { useState } from 'react';
import { SittingCat, WalkingCat, Yarn } from '@/components/CatArt';

export function HeaderCat() {
  const [pets, setPets] = useState(0);

  return (
    <div className="cat-lane relative h-full min-w-0 flex-1">
      <Yarn className="absolute right-0 bottom-1 h-3.5 md:h-4" />
      <button
        type="button"
        aria-label="Pet the cat"
        onClick={() => setPets((n) => n + 1)}
        className="cat-walker focus-visible:ring-ring/50 absolute bottom-1 left-0 h-9 w-12 rounded-md outline-none focus-visible:ring-3 md:h-10.5 md:w-14"
      >
        <span className="cat-turn absolute inset-0">
          <WalkingCat className="cat-walking absolute inset-0 size-full" />
          <SittingCat className="cat-sitting absolute inset-0 size-full" />
        </span>
        {pets > 0 && (
          <span
            key={pets}
            data-testid="cat-hearts"
            aria-hidden
            className="absolute inset-x-0 top-0"
          >
            {[0, 1, 2].map((i) => (
              <span key={i} className="cat-heart" style={{ left: `${15 + i * 28}%` }}>
                ♥
              </span>
            ))}
          </span>
        )}
      </button>
    </div>
  );
}
