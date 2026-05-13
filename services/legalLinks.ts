const fallback = (path: string) => `${window.location.origin}${path}`;

export const legalLinks = {
  privacyPolicy: import.meta.env.VITE_PRIVACY_POLICY_URL || fallback('/legal/privacy.html'),
  terms: import.meta.env.VITE_TERMS_URL || fallback('/legal/terms.html'),
  support: import.meta.env.VITE_SUPPORT_URL || fallback('/legal/support.html'),
  communityGuidelines: import.meta.env.VITE_COMMUNITY_GUIDELINES_URL || fallback('/legal/community-guidelines.html'),
  alcoholDisclaimer: import.meta.env.VITE_ALCOHOL_DISCLAIMER_URL || fallback('/legal/alcohol-disclaimer.html')
};

export const openLegalLink = (url: string) => {
  window.open(url, '_blank', 'noopener,noreferrer');
};
