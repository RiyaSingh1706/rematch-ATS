import { buttonStyles } from "./buttonStyles.js";

export function Button({ variant, className = "", type = "button", ...props }) {
  return <button type={type} className={`${buttonStyles(variant)} ${className}`} {...props} />;
}
