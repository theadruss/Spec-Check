// components/AdSense.js
import { useEffect, useState } from 'react';
import CookieConsent from 'react-cookie-consent';

export default function AdSense({ slot }) {
  const [consent, setConsent] = useState(false);

  useEffect(() => {
    if (consent && window.google) {
      (window.adsbygoogle = window.adsbygoogle || []).push({});
    }
  }, [consent]);

  if (!consent) {
    return (
      <CookieConsent
        location="bottom"
        buttonText="Accept"
        declineButtonText="Decline"
        enableDeclineButton
        onAccept={() => setConsent(true)}
        cookieName="system-specs-consent"
      >
        This site uses cookies for ads and analytics. 
        <span style={{ fontSize: '10px' }}>We respect your privacy.</span>
      </CookieConsent>
    );
  }

  return (
    <ins
      className="adsbygoogle"
      style={{ display: 'block' }}
      data-ad-client="ca-pub-XXXXXXXXXXXXXXXX"
      data-ad-slot={slot}
      data-ad-format="auto"
      data-full-width-responsive="true"
    />
  );
}