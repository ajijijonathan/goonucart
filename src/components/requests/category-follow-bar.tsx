import { Bell, BellRing } from "lucide-react";
import { toggleCategoryFollowAction } from "@/actions/requests";
import { cn } from "@/lib/utils/cn";

interface CategoryFollowBarProps {
  categories: { id: string; name: string; slug: string }[];
  followedCategoryIds: string[];
  campusId: string;
  campusShortName: string;
}

export function CategoryFollowBar({
  categories,
  followedCategoryIds,
  campusId,
  campusShortName,
}: CategoryFollowBarProps) {
  const followedSet = new Set(followedCategoryIds);

  return (
    <div className="rounded-2xl border border-primary/20 bg-primary/5 p-4 space-y-2.5">
      <div className="flex items-start gap-2">
        <BellRing className="h-4 w-4 text-primary mt-0.5 shrink-0" />
        <div>
          <p className="text-sm font-bold text-foreground">
            Seller Alerts on {campusShortName}
          </p>
          <p className="text-xs text-muted-foreground">
            Follow categories you sell in — we&apos;ll alert you immediately when a student posts a matching Goonu Request.
          </p>
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {categories.map((cat) => {
          const isFollowing = followedSet.has(cat.id);
          return (
            <form key={cat.id} action={toggleCategoryFollowAction}>
              <input type="hidden" name="categoryId" value={cat.id} />
              <input type="hidden" name="campusId" value={campusId} />
              <button
                type="submit"
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer",
                  isFollowing
                    ? "border-primary bg-primary text-primary-foreground shadow-xs"
                    : "border-border bg-card text-foreground hover:bg-secondary"
                )}
              >
                {isFollowing ? (
                  <BellRing className="h-3.5 w-3.5" />
                ) : (
                  <Bell className="h-3.5 w-3.5 text-muted-foreground" />
                )}
                <span>{cat.name}</span>
              </button>
            </form>
          );
        })}
      </div>
    </div>
  );
}
