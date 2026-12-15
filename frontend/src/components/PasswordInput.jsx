import { useState } from "react";
import { EyeIcon, EyeOffIcon } from "./Icons.jsx";

// A password field with a show/hide button. Takes the same props as an <input>.
export default function PasswordInput(props) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="input-wrap">
      <input
        {...props}
        className="input"
        type={visible ? "text" : "password"}
      />
      <button
        type="button"
        className="input-toggle"
        onClick={() => setVisible((current) => !current)}
        aria-label={visible ? "Hide password" : "Show password"}
        aria-pressed={visible}
      >
        {visible ? (
          <EyeOffIcon width={20} height={20} />
        ) : (
          <EyeIcon width={20} height={20} />
        )}
      </button>
    </div>
  );
}
