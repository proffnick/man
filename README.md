# MAN

The profile website of **M**berevwua **A**ondoyavga **N**icholas, built as a book.
Plain HTML, CSS and TypeScript. No framework and nothing loaded from other sites.

## Open it

Double-click `index.html`. The built scripts are already in `dist/`.

## Post on the Activity page

Open `assets/activity.js` and add an entry at the top of the list. Nothing needs to be
built. On GitHub you can do this from a phone: open the file, tap the pencil,
add the entry and commit. The site updates by itself a minute or two later.

    {
      date: '2027-01',
      topic: 'Cyber security',
      title: 'One line',
      text: 'Two or three sentences.',
      status: 'In development',
      now: true,
    },

`now: true` shows it as current work. Remove that line when the work is done and
the entry moves to the Record page. `status` and `link` are optional.
Keep two or three items as current work, so the page does not have to scroll.

The repository and the site are public, so post only what anyone may read.

## What changes by itself

`src/dates.ts` works these out on the day of the visit, in Abuja's time:

- the years on the cover, from 2013, when the work in software began, to the current year
- the years of experience, counted from May 2013
- the "ISBN" on both covers and the title page, which is the day's date without
  symbols. It is a decoration and not a registered ISBN.

`src/newyear.ts` plays the New Year drops once for each visitor and stops for
good after 31 January 2027. Until then, add `?newyear` to the address to see it
again. After that, the file and its lines in `index.html` and `src/main.ts` can
be removed.

## The globe

`art/` holds the drawing of the globe: `eq.js` typesets the equations, `globe.html`
wraps them on a sphere and scatters its edge into stars, `render.js` saves the
pictures. It is only needed to draw it again and is not published with the site.

## Change it

- **Words and pages:** `index.html`. Each page is one `<section class="page">`.
  Pages come in pairs, so add or remove two at a time.
- **Look:** `css/style.css`. The colours are at the top.
- **Behaviour:** `src/book.ts` turns the pages, `src/sound.ts` makes the sounds,
  `src/main.ts` connects the buttons, keys and contact details.
- **Sound:** the volume is one number, `level.gain.value`, in `src/sound.ts`.
- **CV:** replace the PDF in `assets/cv/`, keeping the same file name.

After changing anything in `src/`, run:

    npm install
    npm run build

## Publish at iamman.ng

1. Create an empty public repository called `man` under `proffnick`.
2. From this folder, push it to `main`.
3. In the repository, open Settings, then Pages, and set Source to **GitHub Actions**.
4. Open the Actions tab, choose **Publish the book** and run it again.
5. In your account settings, under Pages, add `iamman.ng` as a verified domain.
   GitHub gives you a TXT record to add at the domain's DNS.
6. In the repository's Settings, then Pages, enter `iamman.ng` as the custom domain.
7. At the domain's DNS, remove any default records for `@` and `www`, then add:

       A      @    185.199.108.153
       A      @    185.199.109.153
       A      @    185.199.110.153
       A      @    185.199.111.153
       CNAME  www  proffnick.github.io

8. When GitHub offers it, tick **Enforce HTTPS**. This can take up to 24 hours.

After that, every push to `main` updates the site.

## Fonts

Bodoni Moda and Literata, both under the SIL Open Font License (see `assets/fonts/`).
