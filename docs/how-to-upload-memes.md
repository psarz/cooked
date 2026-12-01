# How to upload memes to the wall

Use the **Upload a meme** button to save an image and its wall entry to GitHub in one commit.
This feature is for repository owners and collaborators, not anonymous visitors.

## Before you begin

- Publish this app from a **public** GitHub repository with at least one commit.
- Install the included Pages workflow and select **Settings > Pages > Source > GitHub Actions**.
- Use a branch that the Pages workflow deploys. The included workflow deploys `main`.
- Make sure your account and repository rules allow direct commits to that branch.
- Use HTTPS or localhost in a current browser.

## Publish an image

1. Select **Upload a meme** on the wall.
2. Choose a PNG, JPEG, or WebP image up to 5 MB and 20 megapixels.
3. Enter a title and select a category.
4. Enter the repository that publishes this site, such as `psarz/your-repository`.
   Leave **Branch** blank for the default branch, or enter an existing deployment branch.
5. [Create a fine-grained personal access token](https://github.com/settings/personal-access-tokens/new).
   Select only the destination repository, grant **Contents: read and write**, and choose a short expiration.
   If your organization requires approval, wait for approval before uploading.
6. Enter the token in the app, not in source code or chat.
7. Confirm that you can publish the image, then select **Publish to the wall**.

The app resizes the image to a maximum edge of 1600 pixels and re-encodes it, removing embedded metadata.
Animation isn't retained. It commits the image under `uploads/` and updates `uploads/index.json` together.
It doesn't overwrite unrelated repository files or force-push the branch.

You can close the upload dialog and keep browsing while the save runs.
Keep the tab open until the status confirms the GitHub save. The token is cleared from the field when the save starts
and isn't stored in cookies, browser storage, the repository, or the published site.

## Check publication

After GitHub confirms the save, the image appears on your current wall. Select **View commit** to inspect the saved files.
Other visitors, refreshed pages, and shared links receive the new meme after the Pages deployment finishes.
Wait for the deployment in the repository's **Actions** tab before sharing a new link.

Browsing uses the published image files and index, not authenticated GitHub API calls.
Stashed uploads persist in your browser after the updated site is deployed.

## Resolve a failed upload

- **Rejected token or access denied:** Check the token expiration, repository selection, Contents permission,
  organization approval, and GitHub API limits.
- **Repository or branch not found:** Enter an existing repository and branch. An account URL isn't a repository.
- **Private repository:** Use a public repository. Images on this wall are public.
- **Branch changed or requires pull requests:** Inspect the repository, then retry if direct commits are allowed.
  The app doesn't bypass repository rules.
- **Final save couldn't be confirmed:** Check the repository before retrying. A network interruption can happen
  after GitHub accepts the commit.
- **Image saved but missing after refresh:** Wait for Pages to deploy. Confirm that you uploaded to the repository
  and branch that publish this site and that the workflow copies the `uploads/` folder.
- **Invalid upload index:** Fix the index in GitHub before retrying. The app won't replace malformed metadata.

Upload only images you're allowed to publish. Removing an image from the wall doesn't erase it from Git history.
Never upload private images, credentials, or personal information.
