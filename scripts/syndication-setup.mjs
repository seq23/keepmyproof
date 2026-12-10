// ONE-TIME SETUP for scripts/syndicate.mjs:
//
//   cd ~/GitHub/boss-os && npm run -s vault:run -- node ~/GitHub/keepmyproof/scripts/syndication-setup.mjs wordpress
//
// wordpress  only points at ~/bin/wpcom-connect.mjs kmp, which makes the one stored posting token
//            KMP_WPCOM_ACCESS_TOKEN (WordPress.com authorization-code flow; application passwords
//            need two-step login, which the account does not have).
// The Blogger lane was retired 10 Dec 2026 (its owner account and keepmyproof.blogspot.com are gone),
// so there is no Blogger setup any more.

function wordpress() {
  console.log([
    'WordPress.com is connected with ~/bin/wpcom-connect.mjs, not here. Run:',
    '  cd ~/GitHub/boss-os && npm run -s vault:run -- node ~/bin/wpcom-connect.mjs kmp',
    'It saves KMP_WPCOM_ACCESS_TOKEN (and the app client id and secret) to the vault. Then copy the token to GitHub:',
    '  cd ~/GitHub/boss-os && npm run -s vault:run -- node ~/GitHub/keepmyproof/scripts/mirror-syndication-secrets.mjs',
  ].join('\n'));
}

const mode = process.argv[2];
if (mode === 'wordpress') wordpress();
else { console.log(mode === 'blogger' ? 'Not set up: the Blogger lane was retired on 10 Dec 2026.' : 'Not set up: say wordpress.'); process.exit(1); }
