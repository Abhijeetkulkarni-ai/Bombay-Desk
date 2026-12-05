"use client";

type Props = {
  title?: string;
  description?: string;
};

export function KitchenHeader({
  title = "Kitchen Command",
  description = "Manage kitchen orders, preparation and service.",
}: Props) {
  return (
    <header className="flex flex-col gap-1">
      <h1 className="text-3xl font-semibold tracking-[-0.045em] text-[#203329]">
        {title}
      </h1>
      <p className="text-sm text-[#7b8981]">{description}</p>
    </header>
  );
}
