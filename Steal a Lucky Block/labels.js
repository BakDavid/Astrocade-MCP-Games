export function createLabels({ T, $ }) {
  const tags = []
  function tag(x, y, z, title, color = '#fff', range = 30) {
    const el = document.createElement('i')
    $('#tags').append(el)
    el.style.color = color
    el.textContent = title
    const t = { pos: new T.Vector3(x, y, z), range, el }
    tags.push(t)
    return t
  }

  return { tag, tags }
}
