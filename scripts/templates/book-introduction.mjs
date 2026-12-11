export function bookIntroduction(lang) {
  return lang === 'es'
  ? `
    <h2>¿Por qué este libro?</h2>
    <p>Este libro nace de la necesidad de recopilar y modernizar consejos fundamentales para programadores. Está inspirado en la obra colectiva <strong>"97 Things Every Programmer Should Know"</strong>, actualizando su espíritu con las lecciones más relevantes del desarrollo moderno.</p>
    <p>El objetivo es ofrecer una hoja de ruta de conocimientos que trascienden lenguajes de programación y frameworks específicos. Consejos que serán igual de válidos hoy que dentro de diez años.</p>

    <h2>¿Qué encontrarás aquí?</h2>
    <p>Esto no es solo una lista de consejos; es una herramienta para:</p>
    <ul>
  <li><strong>Reflexionar</strong> sobre la práctica diaria de la programación.</li>
  <li><strong>Descubrir</strong> principios de diseño y arquitectura que a menudo se pasan por alto.</li>
  <li><strong>Interiorizar</strong> conceptos que te harán mejor profesional, un consejo a la vez.</li>
    </ul>

    <h2>Programación en la era de la IA</h2>
    <p>Vivimos en una época donde la Inteligencia Artificial puede generar código en segundos. Sin embargo, esto hace que <strong>tener unas bases sólidas sea más importante que nunca</strong>.</p>
    <blockquote><p><em>¿Por qué? Porque la IA es una herramienta, no un sustituto del criterio profesional.</em></p></blockquote>
    <p>Entender el "por qué" detrás del código, saber cuándo una solución es escalable, detectar olores en el código y aplicar principios de diseño robustos es lo que permite a un programador guiar a la IA, en lugar de ser guiado por ella.</p>
    <p><strong>Las bases son el cimiento que te permite discernir si lo que la IA genera es realmente la mejor solución para tu problema.</strong></p>
  `
  : `
    <h2>Why this book?</h2>
    <p>This book was born out of the need to collect and modernize fundamental advice for programmers. It is inspired by the collective work <strong>"97 Things Every Programmer Should Know"</strong>, updating its spirit with the most relevant lessons from modern development.</p>
    <p>The goal is to offer a roadmap of knowledge that transcends specific programming languages and frameworks. Tips that will be just as valid today as they will be in ten years.</p>

    <h2>What will you find here?</h2>
    <p>This is not just a list of advice; it is a tool to:</p>
    <ul>
  <li><strong>Reflect</strong> on the daily practice of programming.</li>
  <li><strong>Discover</strong> design and architecture principles that are often overlooked.</li>
  <li><strong>Internalize</strong> concepts that will make you a better professional, one tip at a time.</li>
    </ul>

    <h2>Programming in the AI era</h2>
    <p>We live in an era where Artificial Intelligence can generate code in seconds. However, this makes <strong>having solid foundations more important than ever</strong>.</p>
    <blockquote><p><em>Why? Because AI is a tool, not a substitute for professional judgment.</em></p></blockquote>
    <p>Understanding the "why" behind the code, knowing when a solution is scalable, detecting code smells, and applying robust design principles is what allows a programmer to guide the AI, rather than being guided by it.</p>
    <p><strong>Foundations are the basis that allow you to discern if what the AI generates is really the best solution for your problem.</strong></p>
  `;
}
