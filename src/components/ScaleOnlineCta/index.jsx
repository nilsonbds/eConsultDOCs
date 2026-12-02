import React from 'react';
import styles from './styles.module.css';

export default function ScaleOnlineCta({scale, onlineUrl, benefits}) {
  return (
    <section className={styles.card} aria-label={'Aplicação online de ' + scale}>
      <p className={styles.intro}>Agilize sua prática profissional com a aplicação digital do instrumento.</p>
      <ul className={styles.benefits}>
        {benefits.map(benefit => <li key={benefit}>{benefit}</li>)}
      </ul>
      <a className="button button--primary button--lg" href={onlineUrl}>Aplicar {scale} Online →</a>
      <p className={styles.note}>Disponível por compra avulsa ou em planos elegíveis do eConsult.</p>
    </section>
  );
}
