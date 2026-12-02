import React from 'react';
import styles from './styles.module.css';

export function ScaleFreeInvite() {
  return (
    <aside className={styles.freeInvite} aria-label="Conheça o eConsult FREE">
      <strong>Conheça o eConsult FREE</strong>
      <p>Organize pessoas atendidas, agenda, prontuário, financeiro e acompanhamento em um único sistema.</p>
      <a href="https://econsult.app.br/sistema-gratuito-para-psicologos">Começar grátis →</a>
    </aside>
  );
}

export function ScaleArticleIndex({items}) {
  return (
    <section className={styles.articleIndex} aria-label="Neste artigo você encontrará">
      <p>Neste artigo você encontrará:</p>
      <ul>{items.map((item,i) => <li key={i}>{item}</li>)}</ul>
    </section>
  );
}
