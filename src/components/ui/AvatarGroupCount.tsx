import Avatar from "@/ui/Avatar";

interface AvatarGroupCountProps {
  items: Array<{
    src?: string;
    alt: string;
  }>;
  size?: "small" | "medium" | "large";
}

export default function AvatarGroupCount({
  items,
  size = "medium",
}: AvatarGroupCountProps) {
  const visibleItems = items.slice(0, 2);
  const remainingCount = items.length - visibleItems.length;

  return (
    <div className="flex items-center justify-end -space-x-3" role="group">
      {visibleItems.map((item, index) => (
        <Avatar
          key={`${item.alt}-${index}`}
          src={item.src}
          alt={item.alt}
          size={size}
          className={`relative bg-background border-2 border-background ${index === 0 ? "z-2" : "z-1"}`}
        />
      ))}
      {remainingCount > 0 && (
        <Avatar
          size={size}
          className="relative z-0 border-2 border-background bg-surface-secondary text-xs font-semibold text-foreground"
        >
          +{remainingCount}
        </Avatar>
      )}
    </div>
  );
}
