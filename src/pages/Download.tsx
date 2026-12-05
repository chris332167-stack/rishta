import { Download, ShieldCheck } from "lucide-react";
import SEOHead from "@/components/SEOHead";
import PublicInfoLayout from "@/components/PublicInfoLayout";

const apkUrl = "https://github.com/chris332167-stack/humraaz-flutter/releases/latest/download/humraaz.apk";

const DownloadPage = () => <PublicInfoLayout>
  <SEOHead title="Download Humraaz Android App | humraazapp.apk" description="Download the latest Humraaz Android app (humraazapp.apk) from the official release and follow the safe installation guide." path="/download"/>
  <article className="public-info-article download-page">
    <span className="public-info-eyebrow"><ShieldCheck size={15}/> OFFICIAL ANDROID DOWNLOAD</span>
    <h1>Download Humraaz Android App (humraazapp.apk)</h1>
    <p className="public-info-lede">Get the latest Humraaz Android app directly from the official Humraaz Flutter release.</p>
    <div className="download-facts"><div><b>Version</b><span>Latest stable release — see release notes</span></div><div><b>Compatibility</b><span>Android devices; check the release notes for the minimum supported Android version</span></div><div><b>File name</b><span>humraazapp.apk</span></div></div>
    <a className="public-download-button" href={apkUrl} download="humraazapp.apk"><Download size={19}/> Download humraazapp.apk</a>
    <p className="download-source-note">The download is hosted by GitHub Releases. Only install the APK from this official Humraaz release link.</p>
    <section><h2>Install the APK safely on Android</h2><ol className="install-steps"><li><b>Download the file.</b><span>Tap the download button and wait for humraazapp.apk to finish downloading.</span></li><li><b>Open the downloaded APK.</b><span>Use your browser’s download notification or open the file from your Downloads folder.</span></li><li><b>Allow this browser to install apps, if Android asks.</b><span>In the system prompt, open Settings and enable “Allow from this source” for the browser you used. This permission applies to that source; don’t enable unknown app installs globally.</span></li><li><b>Review and install.</b><span>Return to the installer, review the package prompt, and tap Install. Do not disable Google Play Protect or other device security protections.</span></li><li><b>Turn the permission off afterward.</b><span>For extra safety, return to the same browser setting and disable “Allow from this source” when installation is complete.</span></li></ol></section>
    <section className="download-web-callout"><h2>Prefer to use Humraaz on the web?</h2><p>Desktop and iOS visitors can sign in or create a profile in the browser.</p><a href="/">Open the Humraaz web app</a></section>
  </article>
</PublicInfoLayout>;

export default DownloadPage;
