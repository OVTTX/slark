import { FloatingDock } from "@/components/ui/floating-dock";
import {
  ArrowLeftRight,
  Github,
  Home,
  LayoutGrid,
  Sparkles,
  Terminal,
} from "lucide-react";

export default function FloatingDockDemo() {
  const links = [
    {
      title: "Home",
      icon: <Home className="h-full w-full" />,
      href: "#",
    },
    {
      title: "Products",
      icon: <Terminal className="h-full w-full" />,
      href: "#",
    },
    {
      title: "Components",
      icon: <LayoutGrid className="h-full w-full" />,
      href: "#",
    },
    {
      title: "Slark",
      icon: <Sparkles className="h-full w-full" />,
      href: "#",
    },
    {
      title: "Changelog",
      icon: <ArrowLeftRight className="h-full w-full" />,
      href: "#",
    },
    {
      title: "GitHub",
      icon: <Github className="h-full w-full" />,
      href: "#",
    },
  ];
  return (
    <div className="flex h-[35rem] w-full items-center justify-center">
      <FloatingDock mobileClassName="translate-y-20" items={links} />
    </div>
  );
}
