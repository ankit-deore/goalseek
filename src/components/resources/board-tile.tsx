import Link from "next/link";
import { copy } from "@/config/site";
import { Icon } from "../icon";

type Props = { href: string; name: string; open: number; total: number; muted?: boolean };

export function BoardTile({ href, name, open, total, muted = false }: Props) {
  return (
    <Link href={href} className={`card board-tile ${muted ? "board-tile-muted" : ""}`}>
      <Icon name="board" className="board-tile-icon" />
      <span className="board-tile-name">{name}</span>
      <span className="muted board-tile-count">{copy.resources.openCount(open, total)}</span>
    </Link>
  );
}
