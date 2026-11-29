import { useEffect, useState } from "react";
import type { ChatAttachment as Attachment } from "@/lib/rishtaStore";
import { loadDemoAttachment } from "@/lib/demoMedia";

type Props = { attachment: Attachment };
const LocalChatAttachment = ({ attachment }: Props) => {
  const [url, setUrl] = useState("");
  useEffect(() => {
    let active = true;
    let objectUrl = "";
    void loadDemoAttachment(attachment.id).then((blob) => {
      if (!active || !blob) return;
      objectUrl = URL.createObjectURL(blob);
      setUrl(objectUrl);
    }).catch(() => setUrl(""));
    return () => { active = false; if (objectUrl) URL.revokeObjectURL(objectUrl); };
  }, [attachment.id]);
  if (!url) return <span className="demo-attachment-loading">Loading {attachment.kind === "image" ? "photo" : "voice message"}…</span>;
  return attachment.kind === "image"
    ? <a className="demo-attachment-image" href={url} target="_blank" rel="noreferrer"><img src={url} alt="Attached photo" loading="lazy"/></a>
    : <audio className="demo-attachment-audio" controls preload="none" src={url}/>;
};
export default LocalChatAttachment;
