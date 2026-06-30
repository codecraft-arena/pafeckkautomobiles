import { Users, Truck, CheckCircle, Headphones } from 'lucide-react';
import './About.css';

const About = () => {
  return (
    <main className="about-page" id="about-page">
      <div className="about-page__header">
        <div className="container text-center">
          <h1 className="about-page__title animate-fadeInUp">
            À Propos de <span className="text-gradient">PAFECKK Automobiles</span>
          </h1>
          <p className="about-page__subtitle animate-fadeInUp" style={{ animationDelay: '0.1s' }}>
            Votre partenaire de confiance pour pièces automobiles, lifestyle et technologie
          </p>
        </div>
      </div>

      <section className="about-page__content section-padding">
        <div className="container">
          <div className="about__grid">
            <div className="about__image-wrapper animate-slideInLeft">
              <img 
                src="https://images.unsplash.com/photo-1522071820081-009f0129c71c?w=800&h=600&fit=crop" 
                alt="L'équipe PAFECKK Automobiles" 
                className="about__image" 
              />
              <div className="about__image-gradient"></div>
            </div>
            
            <div className="about__text animate-slideInRight" style={{ animationDelay: '0.2s' }}>
              <span className="badge badge-sky mb-4">Notre Histoire</span>
              <h2>Plus qu'une filière, une <span className="text-gradient-ocean">vision commune</span></h2>
              <p>
                <strong>PAFECKK Automobiles</strong> est votre destination de confiance pour des produits de qualité dans les domaines de l'automobile, du lifestyle et de la technologie. Notre mission est de faciliter l'accès à des pièces automobiles d'origine, des vêtements lifestyle et des produits tech à des prix compétitifs.
              </p>
              <p>
                Fondée sur une passion pour l'automobile et la mécanique, notre entreprise s'est développée pour répondre aux besoins diversifiés de nos clients. Toujours fidèles à notre expertise en <strong>pièces automobiles</strong>, nous avons élargi nos horizons pour offrir une sélection complète d'articles <strong>Lifestyle</strong> et de produits <strong>Tech & Informatique</strong>.
              </p>

              <div className="about__values mt-8">
                <div className="about__value-item">
                  <div className="about__value-icon"><CheckCircle size={24} /></div>
                  <div>
                    <h4>Qualité Supérieure</h4>
                    <p>Des produits rigoureusement testés et sélectionnés.</p>
                  </div>
                </div>
                <div className="about__value-item">
                  <div className="about__value-icon"><Users size={24} /></div>
                  <div>
                    <h4>Service Client</h4>
                    <p>Une équipe professionnelle dédiée à votre satisfaction.</p>
                  </div>
                </div>
                <div className="about__value-item">
                  <div className="about__value-icon"><Headphones size={24} /></div>
                  <div>
                    <h4>Disponibilité</h4>
                    <p>Une équipe réactive et à votre écoute pour vous accompagner.</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
};

export default About;
