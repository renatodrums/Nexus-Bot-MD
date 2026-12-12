import sharp from 'sharp'
for (const size of [192, 512])
  await sharp(
    Buffer.from(
      '<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><rect width="512" height="512" rx="110" fill="#242037"/><circle cx="256" cy="256" r="150" fill="none" stroke="#bc9eff" stroke-width="15"/><ellipse cx="256" cy="256" rx="182" ry="64" transform="rotate(-42 256 256)" fill="none" stroke="#a6b9fc" stroke-width="17"/><circle cx="256" cy="256" r="36" fill="#d7c8ff"/></svg>'
    )
  )
    .resize(size, size)
    .png()
    .toFile('apps/web/public/icon-' + size + '.png')
