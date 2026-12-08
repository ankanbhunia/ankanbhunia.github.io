# Viewing the results

GitHub Pages builds `index.html` with Jekyll and publishes it at
https://ankanbhunia.github.io/zeroart/ using the page's `permalink`.

Keep the source page and `assets` in this folder. The page's base URL points to
`/project_pages/` so its images and videos still load from their original location.

For local preview with Jekyll installed, run `jekyll serve` from the repository
root and open http://localhost:4000/zeroart/ with JavaScript enabled.

You can also open `index.html` directly to preview the images and results without
Jekyll. Asset paths fall back to the neighboring `assets` folder; Jekyll front
matter will appear as text in this source preview.

# Cloudflare Web Analytics

The ZeroART page is prepared for Cloudflare Web Analytics. Tracking is inactive
until a site token is configured and the page is deployed.

1. Sign in at https://dash.cloudflare.com/ and open **Web Analytics**.
2. Select **Add a site**, enter `ankanbhunia.github.io` as the hostname (without
   `https://` or `/zeroart/`), select the hostname, and choose **Done**.
3. Open **Manage site** and copy the `token` value from the JavaScript snippet.
   This is a public analytics site token, not a Cloudflare API token.
4. Paste that value into `cloudflare_web_analytics_token` in the repository's
   `_config.yml`. The page already contains the loader; no extra snippet is needed.
5. Commit and push the configuration and page, then wait for GitHub Pages to deploy.
6. Visit https://ankanbhunia.github.io/zeroart/ and check Cloudflare Web Analytics
   after a few minutes. The dashboard provides visits, page views, countries, and
   referring sources.

The homepage (`/`) and ZeroART page (`/zeroart/`) both use the same Cloudflare
site token. Use the dashboard's path filter to distinguish their traffic.
The homepage is plain HTML and contains the public token directly; if rotating
the token, update both `index.html` and `_config.yml`. Local previews are excluded.
No DNS or nameserver changes are needed for this manual installation.

Official setup instructions: https://developers.cloudflare.com/web-analytics/get-started/

