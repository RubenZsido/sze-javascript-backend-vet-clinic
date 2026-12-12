// Cover page, document defaults, and table of contents (before task includes).

#set page(paper: "a4", numbering: "1", number-align: center)
#set text(lang: "hu", size: 11pt)
#set par(justify: true)

// Full page width per line — fixes “staircase” when grid centers a narrow stack
#let cover-line(body) = block(width: 100%)[
  #align(center)[#body]
]

#let cover-lines(spacing: 0.5em, ..parts) = [
  #for (i, part) in parts.pos().enumerate() [
    #if i > 0 { v(spacing) }
    #cover-line(part)
  ]
]

#page[
  #set par(justify: false)

  #block(width: 100%, height: 100%)[
    #grid(
      columns: (1fr,),
      rows: (1.15fr, auto, 1.45fr, auto, 1.2fr, auto, 0.55fr),
      gutter: 0pt,
      align: horizon + left,
      [],
      cover-lines(
        text(size: 15.5pt, weight: "bold")[Széchenyi István Egyetem],
        text(size: 14pt, weight: "bold")[Gépészmérnöki, Informatikai és],
        text(size: 14pt, weight: "bold")[Villamosmérnöki Kar],
      ),
      [],
      cover-lines(
        spacing: 1em,
        text(size: 18pt, weight: "bold")[Állatorvosi rendelő],
        text(size: 13.5pt)[Javascript alapú backend fejlesztés],
        text(size: 13.5pt)[(GKLB\_INTM131)],
      ),
      [],
      [
        #cover-lines(
          spacing: 0.45em,
          text(size: 14.5pt)[Zsidó Ruben],
          text(size: 14.5pt)[CS1KT0],
          text(size: 14.5pt)[Mérnökinformatikus BSc szak],
        )
        #v(2.4em)
        #cover-line(text(size: 14.5pt)[2027])
      ],
      [],
    )
  ]
]

#pagebreak()
#outline(title: [Tartalomjegyzék], depth: 3)
#pagebreak()