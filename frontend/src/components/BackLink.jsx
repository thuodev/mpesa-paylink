import { Link } from "react-router-dom";
import { ChevronLeftIcon } from "./Icons.jsx";

export default function BackLink({ to, children }) {
  return (
    <Link to={to} className="btn btn-secondary btn-sm back-btn">
      <ChevronLeftIcon width={18} height={18} />
      {children}
    </Link>
  );
}
